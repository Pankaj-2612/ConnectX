
import { Router } from "express";

import {
  createTextStatus,
  uploadStatusMedia,
  getMyStatuses,
  getRecentStatuses,
  markStatusViewed,
  deleteStatus,
} from "../controllers/status.controller";

import authMiddleware from "../middlewares/authMiddleware";
import upload from "../middlewares/uploadMiddleware";

const router = Router();

// Protect all status routes.
router.use(authMiddleware);

// Create text status.
router.post("/", createTextStatus);

// Upload image or video status.
router.post(
  "/upload",
  upload.single("file"),
  uploadStatusMedia
);

// Get logged-in user's statuses.
router.get("/me", getMyStatuses);

// Get statuses from contacts.
router.get("/recent", getRecentStatuses);

// Record a status view.
router.patch("/:statusId/view", markStatusViewed);

// Delete your own status.
router.delete("/:statusId", deleteStatus);

export default router;
