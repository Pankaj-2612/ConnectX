
import { Request, Response } from "express";
import mongoose from "mongoose";
import Conversation from "../models/Conversation";
import User from "../models/User";

// Create or reopen a one-to-one conversation
export const createConversation = async (req: Request, res: Response) => {
  try {
    const userId = req.user?.userId;
    const { participantId } = req.body;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    if (!participantId || !mongoose.Types.ObjectId.isValid(participantId)) {
      return res.status(400).json({
        success: false,
        message: "Valid participant ID is required.",
      });
    }

    if (String(userId) === String(participantId)) {
      return res.status(400).json({
        success: false,
        message: "You cannot start a conversation with yourself.",
      });
    }

    const participant = await User.findById(participantId);

    if (!participant) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    let conversation = await Conversation.findOne({
      isGroup: false,
      participants: { $all: [userId, participantId], $size: 2 },
    });

    if (conversation) {
      // Reopen the conversation for this user if they previously deleted it.
      await Conversation.updateOne(
        { _id: conversation._id },
        { $pull: { deletedFor: userId } }
      );

      conversation = await Conversation.findById(conversation._id)
        .populate("participants", "username email avatar isOnline lastSeen")
        .populate({
          path: "lastMessage",
          populate: {
            path: "sender",
            select: "username avatar",
          },
        });

      return res.status(200).json({
        success: true,
        message: "Conversation found.",
        conversation,
      });
    }

    const newConversation = await Conversation.create({
      participants: [userId, participantId],
      isGroup: false,
      deletedFor: [],
    });

    conversation = await Conversation.findById(newConversation._id)
      .populate("participants", "username email avatar isOnline lastSeen");

    return res.status(201).json({
      success: true,
      message: "Conversation created successfully.",
      conversation,
    });
  } catch (error) {
    console.error("Create conversation error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create conversation.",
    });
  }
};

// Get conversations visible to the logged-in user
export const getMyConversations = async (req: Request, res: Response) => {
  try {
    const userId = req.user?.userId;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const conversations = await Conversation.find({
      participants: userId,
      deletedFor: { $ne: userId },
    })
      .populate("participants", "username email avatar isOnline lastSeen")
      .populate({
        path: "lastMessage",
        populate: {
          path: "sender",
          select: "username avatar",
        },
      })
      .sort({ updatedAt: -1 });

    return res.status(200).json({
      success: true,
      count: conversations.length,
      conversations,
    });
  } catch (error) {
    console.error("Get conversations error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch conversations.",
    });
  }
};

// Get one conversation, provided it has not been deleted by this user
export const getConversationById = async (req: Request, res: Response) => {
  try {
    const userId = req.user?.userId;
    const id = req.params.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid conversation ID.",
      });
    }

    const conversation = await Conversation.findOne({
      _id: id,
      participants: userId,
      deletedFor: { $ne: userId },
    })
      .populate("participants", "username email avatar isOnline lastSeen")
      .populate({
        path: "lastMessage",
        populate: {
          path: "sender",
          select: "username avatar",
        },
      });

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found.",
      });
    }

    return res.status(200).json({
      success: true,
      conversation,
    });
  } catch (error) {
    console.error("Get conversation error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch conversation.",
    });
  }
};
