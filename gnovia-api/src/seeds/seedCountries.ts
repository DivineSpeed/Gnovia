import { Country } from '../models';
import { logger } from '../utils/logger';

const REST_COUNTRIES_API = 'https://restcountries.com/v3.1/all?fields=name,cca2,cca3,region,subregion,flags,capital,languages,currencies,population';

interface RESTCountry {
  name: { common: string };
  cca2: string;
  cca3: string;
  region: string;
  subregion: string;
  flags: { png: string; svg: string };
  capital: string[];
  languages: Record<string, string>;
  currencies: Record<string, { name: string }>;
  population: number;
}

export async function seedCountries(): Promise<void> {
  logger.info('🌍 Fetching countries from REST Countries API...');

  const response = await fetch(REST_COUNTRIES_API);
  if (!response.ok) throw new Error(`REST Countries API failed: ${response.status}`);

  const data = (await response.json()) as RESTCountry[];
  logger.info(`   Received ${data.length} countries`);

  const countries = data.map((c) => ({
    name: c.name.common,
    code: c.cca3,
    alpha2Code: c.cca2,
    region: c.region || 'Unknown',
    subregion: c.subregion || undefined,
    flagUrl: c.flags?.svg || c.flags?.png || undefined,
    capital: c.capital?.[0] || undefined,
    languages: c.languages ? Object.values(c.languages) : [],
    currencies: c.currencies ? Object.values(c.currencies).map((cur) => cur.name) : [],
    population: c.population || 0,
    riskLevel: 'LOW',
  }));

  await Country.deleteMany({});
  await Country.insertMany(countries);
  logger.info(`   ✅ Inserted ${countries.length} countries`);
}
