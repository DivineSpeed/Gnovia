import { Schema, model, type Document, type Types } from 'mongoose';

export interface IItineraryDay extends Document {
  tripDestination: Types.ObjectId;
  date: Date;
  dayNumber: number;
  notes?: string;
}

const itineraryDaySchema = new Schema<IItineraryDay>(
  {
    tripDestination: { type: Schema.Types.ObjectId, ref: 'TripDestination', required: true, index: true },
    date: { type: Date, required: true },
    dayNumber: { type: Number, required: true, min: 1 },
    notes: { type: String },
  },
  { timestamps: true },
);

itineraryDaySchema.index({ tripDestination: 1, dayNumber: 1 }, { unique: true });

export const ItineraryDay = model<IItineraryDay>('ItineraryDay', itineraryDaySchema);
