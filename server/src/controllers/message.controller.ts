
import { Request, Response } from "express";
import mongoose from "mongoose";

import Message from "../models/Message";
import Conversation from "../models/Conversation";
import { getIO } from "../socket";

// Get authenticated user ID
const getUserId = (req: Request): string | null => {
  return (req as any).user?.userId || null;
};

// Check conversation membership
const isConversationMember = async (
  conversationId: string,
  userId: string
): Promise<boolean> => {
  const conversation = await Conversation.findOne({
    _id: conversationId,
    participants: userId,
  });

  return !!conversation;
};

// Send message
export const sendMessage = async (req: Request, res: Response) => {
  try {
    const userId = getUserId(req);
    const { conversationId, content } = req.body;

    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    if (
      !conversationId ||
      !mongoose.Types.ObjectId.isValid(conversationId)
    ) {
      return res.status(400).json({
        message: "Invalid conversation ID",
      });
    }

    if (!content || !content.trim()) {
      return res.status(400).json({
        message: "Message cannot be empty",
      });
    }

    const isMember = await isConversationMember(
      conversationId,
      userId
    );

    if (!isMember) {
      return res.status(403).json({
        message: "You are not a member of this conversation",
      });
    }

    const message = await Message.create({
      conversationId,
      sender: userId,
      content: content.trim(),
      messageType: "text",
    });

    await Conversation.findByIdAndUpdate(conversationId, {
      lastMessage: message._id,
    });

    const populatedMessage = await Message.findById(message._id)
      .populate("sender", "username avatar");

    getIO().to(conversationId).emit(
      "newMessage",
      populatedMessage
    );

    return res.status(201).json(populatedMessage);
  } catch (error) {
    console.error("Send message error:", error);

    return res.status(500).json({
      message: "Failed to send message",
    });
  }
};

// Get conversation messages
export const getMessages = async (req: Request, res: Response) => {
  try {
    const userId = getUserId(req);
    const { conversationId } = req.params;

    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    if (!mongoose.Types.ObjectId.isValid(conversationId)) {
      return res.status(400).json({
        message: "Invalid conversation ID",
      });
    }

    const isMember = await isConversationMember(
      conversationId,
      userId
    );

    if (!isMember) {
      return res.status(403).json({
        message: "You are not a member of this conversation",
      });
    }

    const messages = await Message.find({
      conversationId,
      deletedFor: { $ne: userId },
    })
      .populate("sender", "username avatar")
      .sort({ createdAt: 1 });

    return res.status(200).json(messages);
  } catch (error) {
    console.error("Get messages error:", error);

    return res.status(500).json({
      message: "Failed to get messages",
    });
  }
};

// Mark messages as read
export const markMessagesAsRead = async (
  req: Request,
  res: Response
) => {
  try {
    const userId = getUserId(req);
    const { conversationId } = req.params;

    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    if (!mongoose.Types.ObjectId.isValid(conversationId)) {
      return res.status(400).json({
        message: "Invalid conversation ID",
      });
    }

    const isMember = await isConversationMember(
      conversationId,
      userId
    );

    if (!isMember) {
      return res.status(403).json({
        message: "You are not a member of this conversation",
      });
    }

    await Message.updateMany(
      {
        conversationId,
        sender: { $ne: userId },
        isDeletedForEveryone: false,
        readBy: { $ne: userId },
      },
      {
        $addToSet: { readBy: userId },
        $set: { isRead: true },
      }
    );

    getIO().to(conversationId).emit("messagesRead", {
      conversationId,
      userId,
    });

    return res.status(200).json({
      message: "Messages marked as read",
    });
  } catch (error) {
    console.error("Mark messages read error:", error);

    return res.status(500).json({
      message: "Failed to mark messages as read",
    });
  }
};

// Edit your own message
export const editMessage = async (
  req: Request,
  res: Response
) => {
  try {
    const userId = getUserId(req);
    const { messageId } = req.params;
    const { content } = req.body;

    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    if (!mongoose.Types.ObjectId.isValid(messageId)) {
      return res.status(400).json({
        message: "Invalid message ID",
      });
    }

    if (!content || !content.trim()) {
      return res.status(400).json({
        message: "Message cannot be empty",
      });
    }

    const message = await Message.findById(messageId);

    if (!message) {
      return res.status(404).json({
        message: "Message not found",
      });
    }

    if (message.sender.toString() !== userId) {
      return res.status(403).json({
        message: "You can only edit your own messages",
      });
    }

    if (
      message.messageType !== "text" ||
      message.isDeletedForEveryone
    ) {
      return res.status(400).json({
        message: "This message cannot be edited",
      });
    }

    message.content = content.trim();
    message.isEdited = true;
    message.editedAt = new Date();

    await message.save();

    const updatedMessage = await Message.findById(messageId)
      .populate("sender", "username avatar");

    if (!updatedMessage) {
      return res.status(404).json({
        message: "Updated message not found",
      });
    }

    const conversationId = message.conversationId.toString();

    // Send a payload compatible with ChatLayout and MessageBubble.
    const eventData = {
      messageId: message._id.toString(),
      conversationId,
      content: updatedMessage.content,
      isEdited: true,
      message: updatedMessage,
    };

    // Notify every connected member of this conversation.
    getIO().to(conversationId).emit("messageEdited", eventData);

    return res.status(200).json(updatedMessage);
  } catch (error) {
    console.error("Edit message error:", error);

    return res.status(500).json({
      message: "Failed to edit message",
    });
  }
};

// Delete message for everyone
export const deleteMessage = async (
  req: Request,
  res: Response
) => {
  try {
    const userId = getUserId(req);
    const { messageId } = req.params;

    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    if (!mongoose.Types.ObjectId.isValid(messageId)) {
      return res.status(400).json({
        message: "Invalid message ID",
      });
    }

    const message = await Message.findById(messageId);

    if (!message) {
      return res.status(404).json({
        message: "Message not found",
      });
    }

    if (message.sender.toString() !== userId) {
      return res.status(403).json({
        message: "You can only delete your own messages for everyone",
      });
    }

    if (message.isDeletedForEveryone) {
      return res.status(400).json({
        message: "Message is already deleted",
      });
    }

    message.content = "This message was deleted";
    message.isDeletedForEveryone = true;
    message.isEdited = false;

    await message.save();

    const eventData = {
      messageId: message._id,
      conversationId: message.conversationId,
      content: message.content,
      isDeletedForEveryone: true,
    };

    getIO()
      .to(message.conversationId.toString())
      .emit("messageDeletedForEveryone", eventData);

    return res.status(200).json({
      message: "Message deleted for everyone",
      updatedMessage: message,
    });
  } catch (error) {
    console.error("Delete message error:", error);

    return res.status(500).json({
      message: "Failed to delete message",
    });
  }
};

// Delete message only for the current user
export const deleteMessageForMe = async (
  req: Request,
  res: Response
) => {
  try {
    const userId = getUserId(req);
    const { messageId } = req.params;

    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    if (!mongoose.Types.ObjectId.isValid(messageId)) {
      return res.status(400).json({
        message: "Invalid message ID",
      });
    }

    const message = await Message.findById(messageId);

    if (!message) {
      return res.status(404).json({
        message: "Message not found",
      });
    }

    const isMember = await isConversationMember(
      message.conversationId.toString(),
      userId
    );

    if (!isMember) {
      return res.status(403).json({
        message: "You are not a member of this conversation",
      });
    }

    await Message.updateOne(
      { _id: messageId },
      { $addToSet: { deletedFor: userId } }
    );

    return res.status(200).json({
      message: "Message deleted for you",
      messageId,
    });
  } catch (error) {
    console.error("Delete message for me error:", error);

    return res.status(500).json({
      message: "Failed to delete message",
    });
  }
};
