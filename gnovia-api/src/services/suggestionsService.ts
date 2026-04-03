import { Destination, UserPreference, Category, User } from '../models';
import { computeTravelScore } from './travelScoreService';
import { logger } from '../utils/logger';
import type { IDestination } from '../models/Destination';
import type { ICountry } from '../models/Country';

export interface SuggestionItem {
  destination: IDestination;
  score: {
    overall: number;
    weatherScore: number;
    safetyScore: number;
    seasonScore: number;
    crowdScore: number;
    reasoning: string[];
    computedAt: Date;
  };
  reasoning: string[];
  rank: number;
}

interface SuggestOptions {
  userSub: string;
  travelStyle?: string;
  budgetRange?: string;
  preferredClimate?: string;
  limit?: number;
}

/**
 * Generates personalized destination suggestions based on user preferences.
 */
export async function getSuggestedDestinations(
  options: SuggestOptions,
): Promise<SuggestionItem[]> {
  const limit = options.limit || 5;

  // Look up the MongoDB user by Auth0 sub, then get preferences by user._id
  const dbUser = await User.findOne({ auth0Id: options.userSub }).lean();
  const prefs = dbUser
    ? await UserPreference.findOne({ user: dbUser._id }).lean()
    : null;

  const travelStyle = options.travelStyle || prefs?.travelStyle;
  const budgetRange = options.budgetRange || prefs?.budgetRange;
  const preferredClimate = options.preferredClimate || prefs?.preferredClimate;

  // Build destination filter from preferences
  const filter: Record<string, unknown> = {};
  if (preferredClimate && preferredClimate !== 'ANY') {
    filter.climate = preferredClimate;
  }

  // Budget filter
  if (budgetRange) {
    const budgetMap: Record<string, { max: number }> = {
      BUDGET: { max: 60 },
      MODERATE: { max: 150 },
      LUXURY: { max: 99999 },
    };
    const range = budgetMap[budgetRange];
    if (range) {
      filter.avgBudgetPerDay = { $lte: range.max };
    }
  }

  // Fetch matching destinations with their countries
  const destinations = await Destination.find(filter)
    .populate<{ country: ICountry }>('country')
    .limit(30) // get a pool of candidates
    .lean();

  // Score each destination
  const scoredItems: SuggestionItem[] = [];

  for (const dest of destinations) {
    try {
      const country = dest.country as unknown as ICountry;
      const score = await computeTravelScore(dest as unknown as IDestination, country);

      const matchReasons: string[] = [];

      if (preferredClimate && dest.climate === preferredClimate) {
        matchReasons.push(`Matches your ${preferredClimate} climate preference`);
      }
      if (budgetRange) {
        matchReasons.push(`Fits your ${budgetRange} budget range ($${dest.avgBudgetPerDay}/day)`);
      }
      if (travelStyle) {
        matchReasons.push(`Compatible with ${travelStyle} travel style`);
      }

      scoredItems.push({
        destination: dest as unknown as IDestination,
        score: {
          ...score,
          computedAt: score.computedAt,
        },
        reasoning: [...matchReasons, ...score.reasoning],
        rank: 0,
      });
    } catch (error) {
      logger.warn(`Failed to score destination ${dest.name}:`, error);
    }
  }

  // Sort by overall score descending
  scoredItems.sort((a, b) => b.score.overall - a.score.overall);

  // Assign ranks and limit
  return scoredItems.slice(0, limit).map((item, index) => ({
    ...item,
    rank: index + 1,
  }));
}
