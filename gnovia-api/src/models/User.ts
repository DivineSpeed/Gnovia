import { Schema, model, type Document } from 'mongoose';

export interface IUser extends Document {
  auth0Id: string;
  email: string;
  displayName?: string;
  avatarUrl?: string;
  role: 'USER' | 'ADMIN';
}

const userSchema = new Schema<IUser>(
  {
    auth0Id: { type: String, required: true, unique: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    displayName: { type: String, trim: true },
    avatarUrl: { type: String },
    role: {
      type: String,
      enum: ['USER', 'ADMIN'],
      default: 'USER',
    },
  },
  { timestamps: true },
);

export const User = model<IUser>('User', userSchema);
