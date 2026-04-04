import { Schema, model, type Document, type Types } from 'mongoose';

export interface IWeatherData extends Document {
  destination: Types.ObjectId;
  date: Date;
  temperature?: number;
  feelsLike?: number;
  tempMin?: number;
  tempMax?: number;
  humidity?: number;
  condition?: 'CLEAR' | 'CLOUDS' | 'RAIN' | 'DRIZZLE' | 'THUNDERSTORM' | 'SNOW' | 'MIST' | 'FOG';
  description?: string;
  windSpeed?: number;
  icon?: string;
  suitability?: 'GREAT' | 'GOOD' | 'FAIR' | 'POOR';
  fetchedAt: Date;
}

const weatherDataSchema = new Schema<IWeatherData>(
  {
    destination: { type: Schema.Types.ObjectId, ref: 'Destination', required: true },
    date: { type: Date, required: true },
    temperature: { type: Number },
    feelsLike: { type: Number },
    tempMin: { type: Number },
    tempMax: { type: Number },
    humidity: { type: Number },
    condition: {
      type: String,
      enum: ['CLEAR', 'CLOUDS', 'RAIN', 'DRIZZLE', 'THUNDERSTORM', 'SNOW', 'MIST', 'FOG'],
    },
    description: { type: String },
    windSpeed: { type: Number },
    icon: { type: String },
    suitability: {
      type: String,
      enum: ['GREAT', 'GOOD', 'FAIR', 'POOR'],
    },
    fetchedAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);

// Efficient lookups by destination+date, prevent duplicates
weatherDataSchema.index({ destination: 1, date: 1 }, { unique: true });
// Auto-expire stale weather data after 6 hours
weatherDataSchema.index({ fetchedAt: 1 }, { expireAfterSeconds: 6 * 60 * 60 });

export const WeatherData = model<IWeatherData>('WeatherData', weatherDataSchema);
