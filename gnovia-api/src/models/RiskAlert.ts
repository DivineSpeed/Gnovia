import { Schema, model, type Document, type Types } from 'mongoose';

export interface IRiskAlert extends Document {
  destination?: Types.ObjectId;
  country?: Types.ObjectId;
  type: 'HEALTH' | 'SAFETY' | 'NATURAL';
  severity: 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL';
  title: string;
  description: string;
  source?: string;
  isActive: boolean;
  validFrom?: Date;
  validUntil?: Date;
}

const riskAlertSchema = new Schema<IRiskAlert>(
  {
    destination: { type: Schema.Types.ObjectId, ref: 'Destination' },
    country: { type: Schema.Types.ObjectId, ref: 'Country' },
    type: {
      type: String,
      enum: ['HEALTH', 'SAFETY', 'NATURAL'],
      required: true,
    },
    severity: {
      type: String,
      enum: ['LOW', 'MODERATE', 'HIGH', 'CRITICAL'],
      required: true,
    },
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    source: { type: String },
    isActive: { type: Boolean, default: true },
    validFrom: { type: Date },
    validUntil: { type: Date },
  },
  { timestamps: true },
);

riskAlertSchema.index({ destination: 1, isActive: 1 });
riskAlertSchema.index({ country: 1, isActive: 1 });
riskAlertSchema.index({ type: 1, severity: 1 });

export const RiskAlert = model<IRiskAlert>('RiskAlert', riskAlertSchema);
