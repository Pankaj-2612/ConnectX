
import { Response } from "express";
import mongoose, { FilterQuery } from "mongoose";

import Call, { ICall } from "../models/Call";
import { AuthenticatedRequest } from "../middlewares/authMiddleware";

export const getCallHistory = async (
  req: AuthenticatedRequest,
  res: Response
) => {
  try {
    const userId = req.user?.userId;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "User not authenticated.",
      });
    }

    const filter = req.query.filter as string | undefined;
    const conversationId = req.query.conversationId as
      | string
      | undefined;

    if (filter && filter !== "missed") {
      return res.status(400).json({
        success: false,
        message: "Invalid call history filter.",
      });
    }

    if (
      conversationId &&
      !mongoose.isValidObjectId(conversationId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid conversation ID.",
      });
    }

    const query: FilterQuery<ICall> = {
      $or: [
        { caller: userId },
        { receiver: userId },
      ],
    };

    // Retrieve calls belonging to a particular conversation.
    if (conversationId) {
      query.conversation = conversationId;
    }

    // Keep the existing missed-call filter.
    if (filter === "missed") {
      query.status = "missed";
    }

    const calls = await Call.find(query)
      .populate("caller", "username avatar")
      .populate("receiver", "username avatar")
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      count: calls.length,
      calls,
    });
  } catch (error) {
    console.error("Get call history error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch call history.",
    });
  }
};
