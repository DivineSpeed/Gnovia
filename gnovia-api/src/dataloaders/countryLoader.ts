import DataLoader from 'dataloader';
import { Country, type ICountry } from '../models/Country';

export function createCountryLoader() {
  return new DataLoader<string, ICountry | null>(async (ids) => {
    const countries = await Country.find({ _id: { $in: ids } }).lean<ICountry[]>();
    const countryMap = new Map(countries.map((c) => [c._id.toString(), c]));
    return ids.map((id) => countryMap.get(id.toString()) || null);
  });
}

export function createCountryByCodeLoader() {
  return new DataLoader<string, ICountry | null>(async (codes) => {
    const countries = await Country.find({ code: { $in: codes } }).lean<ICountry[]>();
    const codeMap = new Map(countries.map((c) => [c.code, c]));
    return codes.map((code) => codeMap.get(code) || null);
  });
}
