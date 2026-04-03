import DataLoader from 'dataloader';
import { Category, type ICategory } from '../models/Category';

export function createCategoryLoader() {
  return new DataLoader<string, ICategory | null>(async (ids) => {
    const categories = await Category.find({ _id: { $in: ids } }).lean<ICategory[]>();
    const map = new Map(categories.map((c) => [c._id.toString(), c]));
    return ids.map((id) => map.get(id.toString()) || null);
  });
}
