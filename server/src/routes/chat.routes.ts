
import express from "express";

import {
  createConversation,
  getMyConversations,
  getConversationById,
} from "../controllers/chat.controller";

import { deleteConversationForMe } from "../controllers/conversationDelete.controller";
import authMiddleware from "../middlewares/authMiddleware";

const router = express.Router();

// All chat routes require authentication.
router.use(authMiddleware);

// Create a conversation
router.post("/", createConversation);

// Get the current user's conversations
router.get("/", getMyConversations);

// Get a specific conversation
router.get("/:id", getConversationById);

// Delete a conversation only for the logged-in user
router.delete("/:conversationId", deleteConversationForMe);

export default router;
