import { Schema, model, type Document, type Types } from 'mongoose';

export interface ITripDestination extends Document {
  trip: Types.ObjectId;
  destination: Types.ObjectId;
  arrivalDate: Date;
  departureDate: Date;
  order: number;
  transportMode?: 'FLIGHT' | 'TRAIN' | 'BUS' | 'CAR' | 'FERRY' | 'OTHER';
}

const tripDestinationSchema = new Schema<ITripDestination>(
  {
    trip: { type: Schema.Types.ObjectId, ref: 'Trip', required: true, index: true },
    destination: { type: Schema.Types.ObjectId, ref: 'Destination', required: true },
    arrivalDate: { type: Date, required: true },
    departureDate: { type: Date, required: true },
    order: { type: Number, required: true },
    transportMode: {
      type: String,
      enum: ['FLIGHT', 'TRAIN', 'BUS', 'CAR', 'FERRY', 'OTHER'],
    },
  },
  { timestamps: true },
);

tripDestinationSchema.index({ trip: 1, order: 1 });

export const TripDestination = model<ITripDestination>('TripDestination', tripDestinationSchema);
