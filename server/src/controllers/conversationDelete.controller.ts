
import { Request, Response } from "express";
import mongoose from "mongoose";
import Conversation from "../models/Conversation";

export const deleteConversationForMe = async (
  req: Request,
  res: Response
) => {
  try {
    const conversationId = String(req.params.conversationId || "");

    // Support the user ID property used by the existing JWT middleware.
    const authenticatedUser = req.user as
      | {
          _id?: string;
          userId?: string;
          id?: string;
        }
      | undefined;

    const userId =
      authenticatedUser?.userId ||
      authenticatedUser?._id ||
      authenticatedUser?.id;

    if (!userId) {
      return res.status(401).json({
        message: "Authentication required.",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(401).json({
        message: "Invalid authenticated user.",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(conversationId)) {
      return res.status(400).json({
        message: "Invalid conversation ID.",
      });
    }

    const conversation = await Conversation.findOne({
      _id: conversationId,
      participants: new mongoose.Types.ObjectId(userId),
    });

    if (!conversation) {
      return res.status(404).json({
        message: "Conversation not found.",
      });
    }

    await Conversation.updateOne(
      { _id: conversationId },
      {
        $addToSet: {
          deletedFor: new mongoose.Types.ObjectId(userId),
        },
      }
    );

    return res.status(200).json({
      message: "Conversation deleted from your chat list.",
    });
  } catch (error) {
    console.error("Delete conversation error:", error);

    return res.status(500).json({
      message: "Unable to delete conversation.",
    });
  }
};
