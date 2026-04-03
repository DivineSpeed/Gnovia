import { Schema, model, type Document, type Types } from 'mongoose';

export interface ITrip extends Document {
  user: string;   // Auth0 sub claim
  name: string;
  startDate: Date;
  endDate: Date;
  status: 'PLANNING' | 'UPCOMING' | 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
  totalBudget?: number;
  currency: string;
  coverImageUrl?: string;
  notes?: string;
}

const tripSchema = new Schema<ITrip>(
  {
    user: { type: String, required: true, index: true },
    name: { type: String, required: true, trim: true },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    status: {
      type: String,
      enum: ['PLANNING', 'UPCOMING', 'ACTIVE', 'COMPLETED', 'CANCELLED'],
      default: 'PLANNING',
    },
    totalBudget: { type: Number, min: 0 },
    currency: { type: String, default: 'USD', uppercase: true, trim: true },
    coverImageUrl: { type: String },
    notes: { type: String },
  },
  { timestamps: true },
);

tripSchema.index({ user: 1, status: 1 });
tripSchema.index({ startDate: 1 });

export const Trip = model<ITrip>('Trip', tripSchema);
