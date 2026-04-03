import { Schema, model, type Document, type Types } from 'mongoose';

export interface ITravelScore extends Document {
  destination: Types.ObjectId;
  overall: number;         // 0-100
  weatherScore?: number;
  safetyScore?: number;
  seasonScore?: number;
  crowdScore?: number;
  reasoning: string[];     // Human-readable explanations per factor
  computedAt: Date;
}

const travelScoreSchema = new Schema<ITravelScore>(
  {
    destination: { type: Schema.Types.ObjectId, ref: 'Destination', required: true, unique: true },
    overall: { type: Number, required: true, min: 0, max: 100 },
    weatherScore: { type: Number, min: 0, max: 100 },
    safetyScore: { type: Number, min: 0, max: 100 },
    seasonScore: { type: Number, min: 0, max: 100 },
    crowdScore: { type: Number, min: 0, max: 100 },
    reasoning: [{ type: String }],
    computedAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);

export const TravelScore = model<ITravelScore>('TravelScore', travelScoreSchema);
