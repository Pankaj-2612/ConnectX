
import mongoose, { Document, Model, Schema, Types } from "mongoose";

export type StatusType = "text" | "image" | "video";

export interface IStatusView {
  user: Types.ObjectId;
  viewedAt: Date;
}

export interface IStatus extends Document {
  user: Types.ObjectId;
  content: string;
  statusType: StatusType;
  background?: string;

  viewedBy: IStatusView[];

  expiresAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const statusViewSchema = new Schema<IStatusView>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    viewedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    _id: false,
  }
);

const statusSchema = new Schema<IStatus>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    content: {
      type: String,
      required: true,
      trim: true,
    },

    statusType: {
      type: String,
      enum: ["text", "image", "video"],
      required: true,
      default: "text",
    },

    background: {
      type: String,
      default: "#075E54",
    },

    viewedBy: {
      type: [statusViewSchema],
      default: [],
    },

    expiresAt: {
      type: Date,
      required: true,
      default: () => new Date(Date.now() + 24 * 60 * 60 * 1000),
    },
  },
  {
    timestamps: true,
  }
);

// Automatically remove expired statuses from MongoDB.
statusSchema.index(
  { expiresAt: 1 },
  { expireAfterSeconds: 0 }
);

// Efficiently fetch a user's statuses in chronological order.
statusSchema.index({
  user: 1,
  createdAt: -1,
});

// Efficiently fetch unexpired statuses.
statusSchema.index({
  expiresAt: 1,
  createdAt: -1,
});

const Status: Model<IStatus> =
  mongoose.models.Status ||
  mongoose.model<IStatus>("Status", statusSchema);

export default Status;
