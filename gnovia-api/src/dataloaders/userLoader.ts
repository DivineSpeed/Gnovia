import DataLoader from 'dataloader';
import { User, type IUser } from '../models/User';

export function createUserLoader() {
  return new DataLoader<string, IUser | null>(async (ids) => {
    const users = await User.find({ _id: { $in: ids } }).lean<IUser[]>();
    const map = new Map(users.map((u) => [u._id.toString(), u]));
    return ids.map((id) => map.get(id.toString()) || null);
  });
}

export function createUserByAuth0IdLoader() {
  return new DataLoader<string, IUser | null>(async (auth0Ids) => {
    const users = await User.find({ auth0Id: { $in: auth0Ids } }).lean<IUser[]>();
    const map = new Map(users.map((u) => [u.auth0Id, u]));
    return auth0Ids.map((id) => map.get(id) || null);
  });
}
