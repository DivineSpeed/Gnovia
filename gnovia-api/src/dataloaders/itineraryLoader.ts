import DataLoader from 'dataloader';
import { ItineraryDay, type IItineraryDay } from '../models/ItineraryDay';
import { ItineraryActivity, type IItineraryActivity } from '../models/ItineraryActivity';

export function createItineraryDaysByTripDestLoader() {
  return new DataLoader<string, IItineraryDay[]>(async (tripDestIds) => {
    const days = await ItineraryDay.find({ tripDestination: { $in: tripDestIds } })
      .sort({ dayNumber: 1 })
      .lean<IItineraryDay[]>();
    const map = new Map<string, IItineraryDay[]>();
    for (const day of days) {
      const key = day.tripDestination.toString();
      const arr = map.get(key) || [];
      arr.push(day);
      map.set(key, arr);
    }
    return tripDestIds.map((id) => map.get(id.toString()) || []);
  });
}

export function createItineraryActivitiesByDayLoader() {
  return new DataLoader<string, IItineraryActivity[]>(async (dayIds) => {
    const acts = await ItineraryActivity.find({ itineraryDay: { $in: dayIds } })
      .sort({ startTime: 1 })
      .lean<IItineraryActivity[]>();
    const map = new Map<string, IItineraryActivity[]>();
    for (const act of acts) {
      const key = act.itineraryDay.toString();
      const arr = map.get(key) || [];
      arr.push(act);
      map.set(key, arr);
    }
    return dayIds.map((id) => map.get(id.toString()) || []);
  });
}
