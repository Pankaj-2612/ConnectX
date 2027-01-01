
import { Router } from "express";

import {
  sendMessage,
  getMessages,
  markMessagesAsRead,
  editMessage,
  deleteMessage,
  deleteMessageForMe,
} from "../controllers/message.controller";

import { uploadMedia } from "../controllers/media.controller";
import authMiddleware from "../middlewares/authMiddleware";
import upload from "../middlewares/uploadMiddleware";

const router = Router();

// Protect all message routes
router.use(authMiddleware);

// Upload image or video
router.post("/upload", upload.single("file"), uploadMedia);

// Send text message
router.post("/", sendMessage);

// Get conversation messages
router.get("/:conversationId", getMessages);

// Mark messages as read
router.patch("/:conversationId/read", markMessagesAsRead);

// Edit message
router.patch("/:messageId/edit", editMessage);

// Delete message for everyone
router.delete("/:messageId", deleteMessage);

// Delete message for current user
router.delete("/:messageId/me", deleteMessageForMe);

export default router;
