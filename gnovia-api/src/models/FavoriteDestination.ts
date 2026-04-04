import { Schema, model, type Document, type Types } from 'mongoose';

export interface IFavoriteDestination extends Document {
  user: Types.ObjectId;
  destination: Types.ObjectId;
}

const favoriteDestinationSchema = new Schema<IFavoriteDestination>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    destination: { type: Schema.Types.ObjectId, ref: 'Destination', required: true },
  },
  { timestamps: true },
);

// Prevent duplicate favorites
favoriteDestinationSchema.index({ user: 1, destination: 1 }, { unique: true });

export const FavoriteDestination = model<IFavoriteDestination>('FavoriteDestination', favoriteDestinationSchema);
