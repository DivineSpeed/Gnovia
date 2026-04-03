import { UserPreference, FavoriteDestination, Destination } from '../../models';
import type { GraphQLContext } from '../../types/context';
import type { IUser } from '../../models/User';

export const userTypeResolvers = {
  User: {
    id: (parent: IUser) => parent._id.toString(),

    preferences: async (parent: IUser) => {
      return UserPreference.findOne({ user: parent._id }).lean();
    },

    favorites: async (parent: IUser) => {
      const favs = await FavoriteDestination.find({ user: parent._id })
        .sort({ addedAt: -1 })
        .lean();
      const destIds = favs.map((f) => f.destination);
      return Destination.find({ _id: { $in: destIds } }).lean();
    },
  },

  UserPreference: {
    id: (parent: any) => parent._id.toString(),

    interests: async (parent: any, _: unknown, context: GraphQLContext) => {
      if (!parent.interests || parent.interests.length === 0) return [];
      const results = await Promise.all(
        parent.interests.map((catId: any) =>
          context.loaders.categoryLoader.load(catId.toString()),
        ),
      );
      return results.filter(Boolean);
    },
  },
};
