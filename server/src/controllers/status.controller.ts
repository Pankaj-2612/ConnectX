
import { Request, Response } from "express";
import mongoose from "mongoose";

import Status from "../models/Status";
import Conversation from "../models/Conversation";
import cloudinary from "../config/cloudinary";

interface AuthenticatedRequest extends Request {
  user?: {
    userId: string;
  };
}

const getUserId = (req: Request): string | null => {
  return (req as AuthenticatedRequest).user?.userId || null;
};

// Create a text status.
export const createTextStatus = async (
  req: Request,
  res: Response
) => {
  try {
    const userId = getUserId(req);
    const { content, background } = req.body;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized. Please log in again.",
      });
    }

    if (typeof content !== "string" || !content.trim()) {
      return res.status(400).json({
        success: false,
        message: "Status text cannot be empty.",
      });
    }

    if (content.trim().length > 500) {
      return res.status(400).json({
        success: false,
        message: "Status cannot exceed 500 characters.",
      });
    }

    const status = await Status.create({
      user: userId,
      content: content.trim(),
      statusType: "text",
      background:
        typeof background === "string" ? background : "#075E54",
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
    });

    const populatedStatus = await Status.findById(status._id)
      .populate("user", "username avatar");

    return res.status(201).json({
      success: true,
      message: "Text status shared successfully.",
      data: populatedStatus,
    });
  } catch (error) {
    console.error("Create text status error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create text status.",
    });
  }
};

// Upload an image or video status.
export const uploadStatusMedia = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.user?.userId;
    const file = req.file;

    if (!userId) {
      res.status(401).json({
        success: false,
        message: "Unauthorized. Please log in again.",
      });
      return;
    }

    if (!file) {
      res.status(400).json({
        success: false,
        message: "Please select an image or video.",
      });
      return;
    }

    let statusType: "image" | "video";

    if (file.mimetype.startsWith("image/")) {
      statusType = "image";
    } else if (file.mimetype.startsWith("video/")) {
      statusType = "video";
    } else {
      res.status(400).json({
        success: false,
        message: "Only image and video files are supported.",
      });
      return;
    }

    const uploadResult = await new Promise<{
      secure_url: string;
    }>((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder: "connectx/statuses",
          resource_type: statusType === "video" ? "video" : "image",
        },
        (error, result) => {
          if (error) {
            reject(error);
            return;
          }

          if (!result) {
            reject(new Error("Cloudinary upload returned no result."));
            return;
          }

          resolve({
            secure_url: result.secure_url,
          });
        }
      );

      uploadStream.end(file.buffer);
    });

    const status = await Status.create({
      user: userId,
      content: uploadResult.secure_url,
      statusType,
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
    });

    const populatedStatus = await Status.findById(status._id)
      .populate("user", "username avatar");

    res.status(201).json({
      success: true,
      message: "Status uploaded successfully.",
      data: populatedStatus,
    });
  } catch (error) {
    console.error("Upload status media error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to upload status media.",
    });
  }
};

// Get the logged-in user's active statuses.
export const getMyStatuses = async (
  req: Request,
  res: Response
) => {
  try {
    const userId = getUserId(req);

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized.",
      });
    }

    const statuses = await Status.find({
      user: userId,
      expiresAt: { $gt: new Date() },
    })
      .select("+viewedBy")
      .populate("user", "username avatar")
      .sort({ createdAt: 1 });

    return res.status(200).json({
      success: true,
      data: statuses,
    });
  } catch (error) {
    console.error("Get my statuses error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch your statuses.",
    });
  }
};

// Get active statuses from users you have conversations with.
export const getRecentStatuses = async (
  req: Request,
  res: Response
) => {
  try {
    const userId = getUserId(req);

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized.",
      });
    }

    const conversations = await Conversation.find({
      participants: userId,
    }).select("participants");

    const contactIds = new Set<string>();

    conversations.forEach((conversation) => {
      conversation.participants.forEach((participant) => {
        const participantId = participant.toString();

        if (participantId !== userId) {
          contactIds.add(participantId);
        }
      });
    });

    const contacts = Array.from(contactIds);

    if (contacts.length === 0) {
      return res.status(200).json({
        success: true,
        data: [],
      });
    }

    const statuses = await Status.find({
      user: { $in: contacts },
      expiresAt: { $gt: new Date() },
    })
      .select("+viewedBy")
      .populate("user", "username avatar")
      .sort({ createdAt: 1 });

    return res.status(200).json({
      success: true,
      data: statuses,
    });
  } catch (error) {
    console.error("Get recent statuses error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch recent statuses.",
    });
  }
};

// Mark a contact's status as viewed.
export const markStatusViewed = async (
  req: Request,
  res: Response
) => {
  try {
    const userId = getUserId(req);
    const { statusId } = req.params;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized.",
      });
    }

    if (
      !mongoose.Types.ObjectId.isValid(userId) ||
      !mongoose.Types.ObjectId.isValid(statusId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid user or status ID.",
      });
    }

    const status = await Status.findOne({
      _id: statusId,
      expiresAt: { $gt: new Date() },
    }).select("+viewedBy");

    if (!status) {
      return res.status(404).json({
        success: false,
        message: "Status not found or expired.",
      });
    }

    const statusOwnerId = status.user.toString();

    if (statusOwnerId === userId) {
      return res.status(400).json({
        success: false,
        message: "You cannot view your own status.",
      });
    }

    const isContact = await Conversation.exists({
      participants: {
        $all: [
          new mongoose.Types.ObjectId(userId),
          status.user,
        ],
      },
    });

    if (!isContact) {
      return res.status(403).json({
        success: false,
        message: "You cannot view this status.",
      });
    }

    // Add the viewer only if they have not viewed this status before.
    const updatedStatus = await Status.findOneAndUpdate(
      {
        _id: statusId,
        "viewedBy.user": {
          $ne: new mongoose.Types.ObjectId(userId),
        },
      },
      {
        $push: {
          viewedBy: {
            user: new mongoose.Types.ObjectId(userId),
            viewedAt: new Date(),
          },
        },
      },
      {
        new: true,
      }
    ).select("+viewedBy");

    // If already viewed, fetch the existing record.
    const finalStatus =
      updatedStatus ||
      (await Status.findById(statusId).select("+viewedBy"));

    return res.status(200).json({
      success: true,
      message: "Status view recorded.",
      data: {
        statusId,
        viewedBy: finalStatus?.viewedBy || [],
      },
    });
  } catch (error) {
    console.error("Mark status viewed error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to record status view.",
    });
  }
};

// Delete your own status.
export const deleteStatus = async (
  req: Request,
  res: Response
) => {
  try {
    const userId = getUserId(req);
    const { statusId } = req.params;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized.",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(statusId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid status ID.",
      });
    }

    const status = await Status.findOneAndDelete({
      _id: statusId,
      user: userId,
    });

    if (!status) {
      return res.status(404).json({
        success: false,
        message: "Status not found or you are not its owner.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Status deleted successfully.",
    });
  } catch (error) {
    console.error("Delete status error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete status.",
    });
  }
};
