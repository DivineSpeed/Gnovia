import DataLoader from 'dataloader';
import { Destination, type IDestination } from '../models/Destination';

export function createDestinationLoader() {
  return new DataLoader<string, IDestination | null>(async (ids) => {
    const destinations = await Destination.find({ _id: { $in: ids } }).lean<IDestination[]>();
    const map = new Map(destinations.map((d) => [d._id.toString(), d]));
    return ids.map((id) => map.get(id.toString()) || null);
  });
}

export function createDestinationsByCountryLoader() {
  return new DataLoader<string, IDestination[]>(async (countryIds) => {
    const destinations = await Destination.find({ country: { $in: countryIds } }).lean<IDestination[]>();
    const grouped = new Map<string, IDestination[]>();
    for (const d of destinations) {
      const key = d.country.toString();
      if (!grouped.has(key)) grouped.set(key, []);
      grouped.get(key)!.push(d);
    }
    return countryIds.map((id) => grouped.get(id.toString()) || []);
  });
}
