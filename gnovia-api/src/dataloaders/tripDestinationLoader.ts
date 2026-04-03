import DataLoader from 'dataloader';
import { TripDestination, type ITripDestination } from '../models/TripDestination';

export function createTripDestinationLoader() {
  return new DataLoader<string, ITripDestination | null>(async (ids) => {
    const docs = await TripDestination.find({ _id: { $in: ids } }).lean<ITripDestination[]>();
    const map = new Map(docs.map((d) => [d._id.toString(), d]));
    return ids.map((id) => map.get(id.toString()) || null);
  });
}

export function createTripDestinationsByTripLoader() {
  return new DataLoader<string, ITripDestination[]>(async (tripIds) => {
    const docs = await TripDestination.find({ trip: { $in: tripIds } })
      .sort({ order: 1 })
      .lean<ITripDestination[]>();
    const map = new Map<string, ITripDestination[]>();
    for (const doc of docs) {
      const key = doc.trip.toString();
      const arr = map.get(key) || [];
      arr.push(doc);
      map.set(key, arr);
    }
    return tripIds.map((id) => map.get(id.toString()) || []);
  });
}
