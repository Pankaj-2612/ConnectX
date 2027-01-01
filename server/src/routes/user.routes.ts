
import express from "express";

import {
  getAllUsers,
  getMyProfile,
  searchUsers,
  getUserById,
} from "../controllers/user.controller";

import authMiddleware from "../middlewares/authMiddleware";

const router = express.Router();

// All user routes require authentication
router.use(authMiddleware);

router.get("/", getAllUsers);
router.get("/me", getMyProfile);
router.get("/search", searchUsers);
router.get("/:id", getUserById);

export default router;