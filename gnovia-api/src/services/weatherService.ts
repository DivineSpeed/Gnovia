import { WeatherData, type IWeatherData } from '../models/WeatherData';
import { env } from '../config/env';
import { logger } from '../utils/logger';
import { pubsub, EVENTS } from '../pubsub';

const OWM_BASE = 'https://api.openweathermap.org/data/2.5/weather';
const CACHE_MAX_AGE_MS = 30 * 60 * 1000; // 30 minutes

interface OWMResponse {
  main: { temp: number; feels_like: number; humidity: number; temp_min: number; temp_max: number };
  weather: Array<{ main: string; description: string; icon: string }>;
  wind: { speed: number };
}

function mapCondition(owmMain: string): IWeatherData['condition'] {
  const map: Record<string, IWeatherData['condition']> = {
    Clear: 'CLEAR',
    Clouds: 'CLOUDS',
    Rain: 'RAIN',
    Drizzle: 'DRIZZLE',
    Thunderstorm: 'THUNDERSTORM',
    Snow: 'SNOW',
    Mist: 'MIST',
    Fog: 'FOG',
    Haze: 'MIST',
    Smoke: 'FOG',
  };
  return map[owmMain] || 'CLOUDS';
}

function computeSuitability(
  condition: IWeatherData['condition'],
  temp: number,
  windSpeed: number,
): IWeatherData['suitability'] {
  let score = 100;

  // Temperature penalty
  if (temp < 5 || temp > 40) score -= 40;
  else if (temp < 10 || temp > 35) score -= 20;
  else if (temp < 15 || temp > 30) score -= 5;

  // Condition penalty
  const conditionPenalty: Record<string, number> = {
    CLEAR: 0, CLOUDS: 5, MIST: 15, FOG: 20,
    DRIZZLE: 25, RAIN: 35, THUNDERSTORM: 50, SNOW: 30,
  };
  score -= conditionPenalty[condition || 'CLOUDS'] || 10;

  // Wind penalty
  if (windSpeed > 15) score -= 20;
  else if (windSpeed > 10) score -= 10;

  if (score >= 80) return 'GREAT';
  if (score >= 60) return 'GOOD';
  if (score >= 40) return 'FAIR';
  return 'POOR';
}

export interface WeatherResult {
  temperature: number;
  feelsLike: number;
  tempMin: number;
  tempMax: number;
  humidity: number;
  condition: string;
  description: string;
  icon: string;
  windSpeed: number;
  suitability: string;
  fetchedAt: Date;
}

/**
 * Gets current weather for a destination. Uses MongoDB cache with 30-min TTL.
 */
export async function getWeatherForDestination(
  destinationId: string,
  lat: number,
  lng: number,
): Promise<WeatherResult | null> {
  // Check cache first
  const cached = await WeatherData.findOne({
    destination: destinationId,
    fetchedAt: { $gte: new Date(Date.now() - CACHE_MAX_AGE_MS) },
  }).lean();

  if (cached) {
    // Guard: old cache records may lack essential fields — treat as miss
    if (cached.temperature == null || cached.humidity == null) {
      logger.debug(`Stale cache record for destination ${destinationId}, refetching`);
      await WeatherData.deleteOne({ _id: cached._id });
    } else {
      logger.debug(`Weather cache hit for destination ${destinationId}`);
      return {
        temperature: cached.temperature,
        feelsLike: cached.feelsLike!,
        tempMin: cached.tempMin!,
        tempMax: cached.tempMax!,
        humidity: cached.humidity,
        condition: cached.condition || 'CLOUDS',
        description: cached.description || cached.condition?.toLowerCase() || 'unknown',
        icon: cached.icon || '',
        windSpeed: cached.windSpeed!,
        suitability: cached.suitability || 'FAIR',
        fetchedAt: cached.fetchedAt,
      };
    }
  }

  // Fetch from OpenWeatherMap
  try {
    const url = `${OWM_BASE}?lat=${lat}&lon=${lng}&appid=${env.OPENWEATHER_API_KEY}&units=metric`;
    const response = await fetch(url);

    if (!response.ok) {
      logger.warn(`OpenWeatherMap API error: ${response.status}`);
      return null;
    }

    const data = (await response.json()) as OWMResponse;
    const weather = data.weather[0];
    const condition = mapCondition(weather.main);
    const suitability = computeSuitability(condition, data.main.temp, data.wind.speed);

    // Save to cache (upsert)
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    await WeatherData.findOneAndUpdate(
      { destination: destinationId, date: today },
      {
        $set: {
          temperature: data.main.temp,
          feelsLike: data.main.feels_like,
          tempMin: data.main.temp_min,
          tempMax: data.main.temp_max,
          humidity: data.main.humidity,
          condition,
          description: weather.description,
          windSpeed: data.wind.speed,
          icon: `https://openweathermap.org/img/wn/${weather.icon}@2x.png`,
          suitability,
          fetchedAt: new Date(),
        },
      },
      { upsert: true },
    );

    logger.debug(`Weather fetched and cached for destination ${destinationId}`);

    const result: WeatherResult = {
      temperature: data.main.temp,
      feelsLike: data.main.feels_like,
      tempMin: data.main.temp_min,
      tempMax: data.main.temp_max,
      humidity: data.main.humidity,
      condition: condition || 'CLOUDS',
      description: weather.description,
      icon: `https://openweathermap.org/img/wn/${weather.icon}@2x.png`,
      windSpeed: data.wind.speed,
      suitability: suitability || 'FAIR',
      fetchedAt: new Date(),
    };

    // Publish to subscriptions
    pubsub.publish(EVENTS.WEATHER_UPDATED, {
      weatherUpdated: { destinationId, data: result },
    });

    return result;
  } catch (error) {
    logger.error('Weather fetch failed:', error);
    return null;
  }
}
