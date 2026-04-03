import { Schema, model, type Document, type Types } from 'mongoose';

export interface ICountry extends Document {
  name: string;
  code: string;         // ISO 3166-1 alpha-3 (e.g. "FRA")
  alpha2Code: string;   // ISO 3166-1 alpha-2 (e.g. "FR")
  region: string;
  subregion?: string;
  flagUrl?: string;
  capital?: string;
  languages: string[];
  currencies: string[];
  population?: number;
  riskLevel: 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL';
}

const countrySchema = new Schema<ICountry>(
  {
    name: { type: String, required: true, trim: true },
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    alpha2Code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    region: { type: String, required: true, trim: true },
    subregion: { type: String, trim: true },
    flagUrl: { type: String },
    capital: { type: String, trim: true },
    languages: [{ type: String }],
    currencies: [{ type: String }],
    population: { type: Number },
    riskLevel: {
      type: String,
      enum: ['LOW', 'MODERATE', 'HIGH', 'CRITICAL'],
      default: 'LOW',
    },
  },
  { timestamps: true },
);

countrySchema.index({ name: 'text' });
countrySchema.index({ region: 1 });
countrySchema.index({ riskLevel: 1 });

export const Country = model<ICountry>('Country', countrySchema);
