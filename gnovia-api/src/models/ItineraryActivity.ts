import { Schema, model, type Document, type Types } from 'mongoose';

export interface IItineraryActivity extends Document {
  itineraryDay: Types.ObjectId;
  activity: Types.ObjectId;
  startTime?: string;   // "09:00"
  endTime?: string;     // "11:00"
  notes?: string;
  status: 'PLANNED' | 'CONFIRMED' | 'SKIPPED';
}

const itineraryActivitySchema = new Schema<IItineraryActivity>(
  {
    itineraryDay: { type: Schema.Types.ObjectId, ref: 'ItineraryDay', required: true, index: true },
    activity: { type: Schema.Types.ObjectId, ref: 'Activity', required: true },
    startTime: { type: String },
    endTime: { type: String },
    notes: { type: String },
    status: {
      type: String,
      enum: ['PLANNED', 'CONFIRMED', 'SKIPPED'],
      default: 'PLANNED',
    },
  },
  { timestamps: true },
);

export const ItineraryActivity = model<IItineraryActivity>('ItineraryActivity', itineraryActivitySchema);
