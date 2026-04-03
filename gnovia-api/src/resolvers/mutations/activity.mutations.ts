import { Activity, Destination, Category } from '../../models';
import { NotFoundError } from '../../utils/errors';

export const activityMutations = {
  Mutation: {
    createActivity: async (
      _: unknown,
      args: {
        input: {
          name: string;
          destinationId: string;
          categoryIds?: string[];
          type: string;
          duration?: number;
          estimatedCost?: number;
          rating?: number;
          description?: string;
          imageUrl?: string;
        };
      },
    ) => {
      // Verify destination exists
      const destination = await Destination.findById(args.input.destinationId);
      if (!destination) throw new NotFoundError('Destination', args.input.destinationId);

      const activity = await Activity.create({
        name: args.input.name,
        destination: args.input.destinationId,
        categories: args.input.categoryIds || [],
        type: args.input.type,
        duration: args.input.duration,
        estimatedCost: args.input.estimatedCost,
        rating: args.input.rating,
        description: args.input.description,
        imageUrl: args.input.imageUrl,
      });

      return activity.toObject();
    },

    updateActivity: async (
      _: unknown,
      args: { id: string; input: Record<string, unknown> },
    ) => {
      const updateData: Record<string, unknown> = { ...args.input };

      // Remap field names for Mongoose
      if (updateData.destinationId) {
        const dest = await Destination.findById(updateData.destinationId);
        if (!dest) throw new NotFoundError('Destination', updateData.destinationId as string);
        updateData.destination = updateData.destinationId;
        delete updateData.destinationId;
      }
      if (updateData.categoryIds) {
        updateData.categories = updateData.categoryIds;
        delete updateData.categoryIds;
      }

      const activity = await Activity.findByIdAndUpdate(
        args.id,
        { $set: updateData },
        { new: true, runValidators: true },
      ).lean();

      if (!activity) throw new NotFoundError('Activity', args.id);
      return activity;
    },

    deleteActivity: async (_: unknown, args: { id: string }) => {
      const result = await Activity.findByIdAndDelete(args.id);
      if (!result) throw new NotFoundError('Activity', args.id);
      return true;
    },
  },
};
