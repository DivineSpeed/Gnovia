import DataLoader from 'dataloader';
import { Activity, type IActivity } from '../models/Activity';

export function createActivityLoader() {
  return new DataLoader<string, IActivity | null>(async (ids) => {
    const activities = await Activity.find({ _id: { $in: ids } }).lean<IActivity[]>();
    const map = new Map(activities.map((a) => [a._id.toString(), a]));
    return ids.map((id) => map.get(id.toString()) || null);
  });
}

export function createActivitiesByDestinationLoader() {
  return new DataLoader<string, IActivity[]>(async (destinationIds) => {
    const activities = await Activity.find({ destination: { $in: destinationIds } }).lean<IActivity[]>();
    const grouped = new Map<string, IActivity[]>();
    for (const a of activities) {
      const key = a.destination.toString();
      if (!grouped.has(key)) grouped.set(key, []);
      grouped.get(key)!.push(a);
    }
    return destinationIds.map((id) => grouped.get(id.toString()) || []);
  });
}
