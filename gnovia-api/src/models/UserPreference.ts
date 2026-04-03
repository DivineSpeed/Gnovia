import { Schema, model, type Document, type Types } from 'mongoose';

export interface IUserPreference extends Document {
  user: Types.ObjectId;
  travelStyle?: 'ADVENTURE' | 'RELAX' | 'CULTURE' | 'MIXED';
  budgetRange?: 'BUDGET' | 'MODERATE' | 'LUXURY';
  preferredClimate?: 'TROPICAL' | 'DRY' | 'TEMPERATE' | 'CONTINENTAL' | 'POLAR' | 'ANY';
  interests: Types.ObjectId[];  // Category refs
  dietaryRestrictions: string[];
}

const userPreferenceSchema = new Schema<IUserPreference>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    travelStyle: {
      type: String,
      enum: ['ADVENTURE', 'RELAX', 'CULTURE', 'MIXED'],
    },
    budgetRange: {
      type: String,
      enum: ['BUDGET', 'MODERATE', 'LUXURY'],
    },
    preferredClimate: {
      type: String,
      enum: ['TROPICAL', 'DRY', 'TEMPERATE', 'CONTINENTAL', 'POLAR', 'ANY'],
    },
    interests: [{ type: Schema.Types.ObjectId, ref: 'Category' }],
    dietaryRestrictions: [{ type: String }],
  },
  { timestamps: true },
);

export const UserPreference = model<IUserPreference>('UserPreference', userPreferenceSchema);
