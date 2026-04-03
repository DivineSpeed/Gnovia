import DataLoader from 'dataloader';
import { Trip, type ITrip } from '../models/Trip';

export function createTripLoader() {
  return new DataLoader<string, ITrip | null>(async (ids) => {
    const trips = await Trip.find({ _id: { $in: ids } }).lean<ITrip[]>();
    const map = new Map(trips.map((t) => [t._id.toString(), t]));
    return ids.map((id) => map.get(id.toString()) || null);
  });
}

export function createTripsByUserLoader() {
  return new DataLoader<string, ITrip[]>(async (userSubs) => {
    const trips = await Trip.find({ user: { $in: userSubs } })
      .sort({ startDate: -1 })
      .lean<ITrip[]>();
    const map = new Map<string, ITrip[]>();
    for (const trip of trips) {
      const arr = map.get(trip.user) || [];
      arr.push(trip);
      map.set(trip.user, arr);
    }
    return userSubs.map((sub) => map.get(sub) || []);
  });
}
