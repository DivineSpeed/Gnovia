import { Destination, Country } from '../../models';
import { NotFoundError, ValidationError } from '../../utils/errors';

export const destinationMutations = {
  Mutation: {
    createDestination: async (
      _: unknown,
      args: {
        input: {
          name: string;
          countryId: string;
          lat: number;
          lng: number;
          description?: string;
          imageUrl?: string;
          photos?: string[];
          timezone?: string;
          bestSeason?: string;
          avgBudgetPerDay?: number;
          climate?: string;
        };
      },
    ) => {
      // Verify country exists
      const country = await Country.findById(args.input.countryId);
      if (!country) throw new NotFoundError('Country', args.input.countryId);

      const destination = await Destination.create({
        name: args.input.name,
        country: args.input.countryId,
        lat: args.input.lat,
        lng: args.input.lng,
        description: args.input.description,
        imageUrl: args.input.imageUrl,
        photos: args.input.photos || [],
        timezone: args.input.timezone,
        bestSeason: args.input.bestSeason,
        avgBudgetPerDay: args.input.avgBudgetPerDay,
        climate: args.input.climate,
      });

      return destination.toObject();
    },

    updateDestination: async (
      _: unknown,
      args: { id: string; input: Record<string, unknown> },
    ) => {
      // Remap countryId → country for Mongoose
      const updateData: Record<string, unknown> = { ...args.input };
      if (updateData.countryId) {
        const country = await Country.findById(updateData.countryId);
        if (!country) throw new NotFoundError('Country', updateData.countryId as string);
        updateData.country = updateData.countryId;
        delete updateData.countryId;
      }

      const destination = await Destination.findByIdAndUpdate(
        args.id,
        { $set: updateData },
        { new: true, runValidators: true },
      ).lean();

      if (!destination) throw new NotFoundError('Destination', args.id);
      return destination;
    },

    deleteDestination: async (_: unknown, args: { id: string }) => {
      const result = await Destination.findByIdAndDelete(args.id);
      if (!result) throw new NotFoundError('Destination', args.id);
      return true;
    },
  },
};
