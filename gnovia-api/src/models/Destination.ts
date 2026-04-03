import { Schema, model, type Document, type Types } from 'mongoose';

export interface IDestination extends Document {
  name: string;
  country: Types.ObjectId;
  lat: number;
  lng: number;
  description?: string;
  imageUrl?: string;
  photos: string[];
  timezone?: string;
  bestSeason?: string;
  avgBudgetPerDay?: number;
  climate?: 'TROPICAL' | 'DRY' | 'TEMPERATE' | 'CONTINENTAL' | 'POLAR';
}

const destinationSchema = new Schema<IDestination>(
  {
    name: { type: String, required: true, trim: true },
    country: { type: Schema.Types.ObjectId, ref: 'Country', required: true, index: true },
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
    description: { type: String },
    imageUrl: { type: String },
    photos: [{ type: String }],
    timezone: { type: String },
    bestSeason: { type: String, trim: true },
    avgBudgetPerDay: { type: Number, min: 0 },
    climate: {
      type: String,
      enum: ['TROPICAL', 'DRY', 'TEMPERATE', 'CONTINENTAL', 'POLAR'],
    },
  },
  { timestamps: true },
);

destinationSchema.index({ name: 'text', description: 'text' });
destinationSchema.index({ climate: 1 });
destinationSchema.index({ avgBudgetPerDay: 1 });

export const Destination = model<IDestination>('Destination', destinationSchema);
