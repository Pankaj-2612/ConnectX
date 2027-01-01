
import mongoose, { Document, Schema, Types } from "mongoose";

export interface ICall extends Document {
  conversation: Types.ObjectId;
  caller: Types.ObjectId;
  receiver: Types.ObjectId;

  callType: "audio" | "video";

  status:
    | "ringing"
    | "answered"
    | "rejected"
    | "missed"
    | "ended"
    | "failed";

  startedAt: Date;
  answeredAt?: Date;
  endedAt?: Date;

  duration: number;
  endReason?: string;
}

const CallSchema = new Schema<ICall>(
  {
    conversation: {
      type: Schema.Types.ObjectId,
      ref: "Conversation",
      required: true,
      index: true,
    },

    caller: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    receiver: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    callType: {
      type: String,
      enum: ["audio", "video"],
      required: true,
    },

    status: {
      type: String,
      enum: [
        "ringing",
        "answered",
        "rejected",
        "missed",
        "ended",
        "failed",
      ],
      default: "ringing",
      index: true,
    },

    startedAt: {
      type: Date,
      default: Date.now,
    },

    answeredAt: {
      type: Date,
    },

    endedAt: {
      type: Date,
    },

    duration: {
      type: Number,
      default: 0,
      min: 0,
    },

    endReason: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

// Efficiently retrieve call history for either participant.
CallSchema.index({ caller: 1, createdAt: -1 });
CallSchema.index({ receiver: 1, createdAt: -1 });

const Call =
  mongoose.models.Call || mongoose.model<ICall>("Call", CallSchema);

export default Call;
