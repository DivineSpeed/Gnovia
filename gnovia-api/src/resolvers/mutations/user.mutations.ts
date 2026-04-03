import { User, UserPreference, FavoriteDestination, Destination } from '../../models';
import { AuthenticationError, NotFoundError } from '../../utils/errors';
import type { GraphQLContext } from '../../types/context';

export const userMutations = {
  Mutation: {
    updateProfile: async (
      _: unknown,
      args: { input: { displayName?: string; avatarUrl?: string } },
      context: GraphQLContext,
    ) => {
      if (!context.dbUser) throw new AuthenticationError();

      const updated = await User.findByIdAndUpdate(
        context.dbUser._id,
        { $set: args.input },
        { new: true, runValidators: true },
      ).lean();

      if (!updated) throw new NotFoundError('User');
      return updated;
    },

    updatePreferences: async (
      _: unknown,
      args: {
        input: {
          travelStyle?: string;
          budgetRange?: string;
          preferredClimate?: string;
          interestIds?: string[];
          dietaryRestrictions?: string[];
        };
      },
      context: GraphQLContext,
    ) => {
      if (!context.dbUser) throw new AuthenticationError();

      const updateData: Record<string, unknown> = { ...args.input };
      if (updateData.interestIds) {
        updateData.interests = updateData.interestIds;
        delete updateData.interestIds;
      }

      const prefs = await UserPreference.findOneAndUpdate(
        { user: context.dbUser._id },
        { $set: updateData, $setOnInsert: { user: context.dbUser._id } },
        { upsert: true, new: true, runValidators: true },
      ).lean();

      return prefs;
    },

    toggleFavorite: async (
      _: unknown,
      args: { destinationId: string },
      context: GraphQLContext,
    ) => {
      if (!context.dbUser) throw new AuthenticationError();

      // Verify destination exists
      const destination = await Destination.findById(args.destinationId).lean();
      if (!destination) throw new NotFoundError('Destination', args.destinationId);

      // Check if already favorited
      const existing = await FavoriteDestination.findOne({
        user: context.dbUser._id,
        destination: args.destinationId,
      });

      if (existing) {
        // Remove favorite
        await FavoriteDestination.deleteOne({ _id: existing._id });
        return { isFavorited: false, destination };
      } else {
        // Add favorite
        await FavoriteDestination.create({
          user: context.dbUser._id,
          destination: args.destinationId,
        });
        return { isFavorited: true, destination };
      }
    },
  },
};
