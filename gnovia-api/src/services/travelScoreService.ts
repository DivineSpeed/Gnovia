import { RiskAlert, TravelScore, type ITravelScore } from '../models';
import { getWeatherForDestination } from './weatherService';
import { logger } from '../utils/logger';
import { pubsub, EVENTS } from '../pubsub';
import type { IDestination } from '../models/Destination';
import type { ICountry } from '../models/Country';

const CACHE_MAX_AGE_MS = 60 * 60 * 1000; // 1 hour

export interface ScoreResult {
  overall: number;
  weatherScore: number;
  safetyScore: number;
  seasonScore: number;
  crowdScore: number;
  reasoning: string[];
  computedAt: Date;
}

/**
 * Computes a 0-100 travel score for a destination.
 */
export async function computeTravelScore(
  destination: IDestination,
  country: ICountry,
): Promise<ScoreResult> {
  // Check cache
  const cached = await TravelScore.findOne({
    destination: destination._id,
    computedAt: { $gte: new Date(Date.now() - CACHE_MAX_AGE_MS) },
  }).lean();

  if (cached) {
    return {
      overall: cached.overall,
      weatherScore: cached.weatherScore || 0,
      safetyScore: cached.safetyScore || 0,
      seasonScore: cached.seasonScore || 0,
      crowdScore: cached.crowdScore || 0,
      reasoning: cached.reasoning,
      computedAt: cached.computedAt,
    };
  }

  const reasoning: string[] = [];

  // ── 1. Weather Score (30%) ──
  let weatherScore = 70; // default if API unavailable
  const weather = await getWeatherForDestination(
    destination._id.toString(),
    destination.lat,
    destination.lng,
  );
  if (weather) {
    const suitabilityMap: Record<string, number> = {
      GREAT: 95, GOOD: 75, FAIR: 50, POOR: 25,
    };
    weatherScore = suitabilityMap[weather.suitability] || 50;
    reasoning.push(`Weather is ${weather.suitability.toLowerCase()} (${weather.description}, ${Math.round(weather.temperature)}°C)`);
  } else {
    reasoning.push('Weather data unavailable, using default score');
  }

  // ── 2. Safety Score (25%) ──
  let safetyScore = 90;
  const riskMap: Record<string, number> = {
    LOW: 95, MODERATE: 65, HIGH: 35, CRITICAL: 10,
  };
  safetyScore = riskMap[country.riskLevel] || 70;
  reasoning.push(`Country risk level: ${country.riskLevel} (safety: ${safetyScore}/100)`);

  // Check active alerts for this destination
  const activeAlerts = await RiskAlert.countDocuments({
    $or: [
      { country: country._id, isActive: true },
      { destination: destination._id, isActive: true },
    ],
    validFrom: { $lte: new Date() },
    validUntil: { $gte: new Date() },
  });

  if (activeAlerts > 0) {
    safetyScore = Math.max(10, safetyScore - activeAlerts * 15);
    reasoning.push(`${activeAlerts} active risk alert(s) affecting score`);
  }

  // ── 3. Season Score (25%) ──
  let seasonScore = 60; // default
  const currentMonth = new Date().toLocaleString('en', { month: 'long' });
  const seasonMap: Record<string, string[]> = {
    Spring: ['March', 'April', 'May'],
    Summer: ['June', 'July', 'August'],
    Fall: ['September', 'October', 'November'],
    Winter: ['December', 'January', 'February'],
  };

  if (destination.bestSeason) {
    const seasons = destination.bestSeason.split(',').map((s) => s.trim());
    let isInSeason = false;
    for (const season of seasons) {
      const months = seasonMap[season] || [];
      if (months.includes(currentMonth)) {
        isInSeason = true;
        break;
      }
    }
    if (destination.bestSeason.toLowerCase().includes('year-round')) {
      isInSeason = true;
    }

    seasonScore = isInSeason ? 95 : 40;
    reasoning.push(
      isInSeason
        ? `Great timing! Best season: ${destination.bestSeason}`
        : `Off-season (best: ${destination.bestSeason})`,
    );
  }

  // ── 4. Budget Score (20%) ──
  let crowdScore = 70; // repurpose crowdScore as budgetScore
  const budget = destination.avgBudgetPerDay || 100;
  if (budget <= 50) { crowdScore = 95; reasoning.push('Very budget-friendly destination'); }
  else if (budget <= 100) { crowdScore = 80; reasoning.push('Moderately priced destination'); }
  else if (budget <= 150) { crowdScore = 60; reasoning.push('Mid-range budget destination'); }
  else if (budget <= 200) { crowdScore = 40; reasoning.push('Premium destination'); }
  else { crowdScore = 25; reasoning.push('Luxury-priced destination'); }

  // ── Weighted Overall ──
  const overall = Math.round(
    weatherScore * 0.30 +
    safetyScore * 0.25 +
    seasonScore * 0.25 +
    crowdScore * 0.20,
  );

  // Cache the result
  await TravelScore.findOneAndUpdate(
    { destination: destination._id },
    {
      $set: {
        overall,
        weatherScore,
        safetyScore,
        seasonScore,
        crowdScore,
        reasoning,
        computedAt: new Date(),
      },
    },
    { upsert: true },
  );

  const result: ScoreResult = { overall, weatherScore, safetyScore, seasonScore, crowdScore, reasoning, computedAt: new Date() };

  // Publish to subscriptions (fire-and-forget)
  pubsub.publish(EVENTS.TRAVEL_SCORE_UPDATED, {
    travelScoreUpdated: { destinationId: destination._id.toString(), data: result },
  });

  return result;
}
