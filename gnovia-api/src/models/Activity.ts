import { Schema, model, type Document, type Types } from 'mongoose';

export interface IActivity extends Document {
  name: string;
  destination: Types.ObjectId;
  categories: Types.ObjectId[];
  type: 'OUTDOOR' | 'INDOOR' | 'BOTH';
  duration?: number;        // minutes
  estimatedCost?: number;
  rating?: number;
  description?: string;
  imageUrl?: string;
}

const activitySchema = new Schema<IActivity>(
  {
    name: { type: String, required: true, trim: true },
    destination: { type: Schema.Types.ObjectId, ref: 'Destination', required: true, index: true },
    categories: [{ type: Schema.Types.ObjectId, ref: 'Category' }],
    type: {
      type: String,
      enum: ['OUTDOOR', 'INDOOR', 'BOTH'],
      required: true,
    },
    duration: { type: Number, min: 0 },
    estimatedCost: { type: Number, min: 0 },
    rating: { type: Number, min: 0, max: 5 },
    description: { type: String },
    imageUrl: { type: String },
  },
  { timestamps: true },
);

activitySchema.index({ name: 'text', description: 'text' });
activitySchema.index({ type: 1 });
activitySchema.index({ categories: 1 });

export const Activity = model<IActivity>('Activity', activitySchema);
