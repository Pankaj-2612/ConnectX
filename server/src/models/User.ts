
import mongoose, { Schema, Document } from "mongoose";

export type AuthProvider = "google" | "github";

export interface IUser extends Document {
  username: string;
  email?: string;
  password?: string;
  avatar?: string;
  authProviders: AuthProvider[];
  googleId?: string;
  githubId?: string;
  isOnline: boolean;
  lastSeen?: Date;
}

const UserSchema = new Schema<IUser>(
  {
    username: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
    },

    email: {
      type: String,
      lowercase: true,
      trim: true,
      sparse: true,
      unique: true,
    },

    password: {
      type: String,
      select: false,
      default: undefined,
    },

    avatar: {
      type: String,
      default: "",
    },

    authProviders: {
      type: [
        {
          type: String,
          enum: ["google", "github"],
        },
      ],
      default: [],
    },

    googleId: {
      type: String,
      unique: true,
      sparse: true,
    },

    githubId: {
      type: String,
      unique: true,
      sparse: true,
    },

    isOnline: {
      type: Boolean,
      default: false,
    },

    lastSeen: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model<IUser>("User", UserSchema);
