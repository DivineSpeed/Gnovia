import { Schema, model, type Document, type Types } from 'mongoose';

export interface IFavoriteDestination extends Document {
  user: Types.ObjectId;
  destination: Types.ObjectId;
  addedAt: Date;
}

const favoriteDestinationSchema = new Schema<IFavoriteDestination>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    destination: { type: Schema.Types.ObjectId, ref: 'Destination', required: true },
    addedAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);

// Prevent duplicate favorites
favoriteDestinationSchema.index({ user: 1, destination: 1 }, { unique: true });

export const FavoriteDestination = model<IFavoriteDestination>('FavoriteDestination', favoriteDestinationSchema);
