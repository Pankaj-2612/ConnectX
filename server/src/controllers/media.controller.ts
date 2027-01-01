
import { Request, Response } from "express";
import mongoose from "mongoose";

import cloudinary from "../config/cloudinary";
import Conversation from "../models/Conversation";
import Message from "../models/Message";
import { getIO } from "../socket";

interface AuthenticatedRequest extends Request {
  user?: {
    userId: string;
  };
}

export const uploadMedia = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.user?.userId;
    const { conversationId } = req.body;
    const file = req.file;

    if (!userId) {
      res.status(401).json({
        success: false,
        message: "Unauthorized. Please log in again.",
      });
      return;
    }

    if (!conversationId || !mongoose.Types.ObjectId.isValid(conversationId)) {
      res.status(400).json({
        success: false,
        message: "A valid conversation ID is required.",
      });
      return;
    }

    if (!file) {
      res.status(400).json({
        success: false,
        message: "Please select an image or video to upload.",
      });
      return;
    }

    const conversation = await Conversation.findById(conversationId);

    if (!conversation) {
      res.status(404).json({
        success: false,
        message: "Conversation not found.",
      });
      return;
    }

    const isParticipant = conversation.participants.some(
      (participant) => participant.toString() === userId
    );

    if (!isParticipant) {
      res.status(403).json({
        success: false,
        message: "You are not a participant in this conversation.",
      });
      return;
    }

    let messageType: "image" | "video";

    if (file.mimetype.startsWith("image/")) {
      messageType = "image";
    } else if (file.mimetype.startsWith("video/")) {
      messageType = "video";
    } else {
      res.status(400).json({
        success: false,
        message: "Only image and video files are supported.",
      });
      return;
    }

    // Upload the file buffer to Cloudinary.
    const uploadResult = await new Promise<{
      secure_url: string;
    }>((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder: "connectx/media",
          resource_type: messageType === "video" ? "video" : "image",
        },
        (error, result) => {
          if (error) {
            reject(error);
            return;
          }

          if (!result) {
            reject(new Error("Cloudinary did not return an upload result."));
            return;
          }

          resolve({
            secure_url: result.secure_url,
          });
        }
      );

      uploadStream.end(file.buffer);
    });

    // Save the uploaded media as a chat message.
    const message = await Message.create({
      conversationId,
      sender: userId,
      content: uploadResult.secure_url,
      messageType,
    });

    // Update the conversation's latest message.
    conversation.lastMessage = message._id as mongoose.Types.ObjectId;
    await conversation.save();

    // Populate sender details for the frontend.
    const populatedMessage = await Message.findById(message._id).populate(
      "sender",
      "username avatar"
    );

    if (!populatedMessage) {
      res.status(500).json({
        success: false,
        message: "Media uploaded, but the message could not be retrieved.",
      });
      return;
    }

    // Send the new media message to everyone in the conversation.
    getIO().to(conversationId).emit("newMessage", populatedMessage);

    res.status(201).json({
      success: true,
      message: "Media uploaded successfully.",
      data: populatedMessage,
    });
  } catch (error) {
    console.error("Media upload error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to upload media.",
    });
  }
};
