
import { Request, Response } from "express";
import User from "../models/User";

// GET ALL USERS
export const getAllUsers = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const users = await User.find()
      .select("username email avatar isOnline lastSeen")
      .sort({ username: 1 });

    res.status(200).json({
      success: true,
      count: users.length,
      users,
    });
  } catch (error) {
    console.error("Get all users error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch users",
    });
  }
};

// GET LOGGED-IN USER PROFILE
export const getMyProfile = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const userId = req.user?.userId;

    if (!userId) {
      res.status(401).json({
        message: "User not authenticated",
      });
      return;
    }

    const user = await User.findById(userId)
      .select("username email avatar isOnline lastSeen");

    if (!user) {
      res.status(404).json({
        message: "User not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      user,
    });
  } catch (error) {
    console.error("Get profile error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch profile",
    });
  }
};

// SEARCH USERS
export const searchUsers = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const query = req.query.username as string;

    if (!query || !query.trim()) {
      res.status(400).json({
        message: "Please provide a username to search",
      });
      return;
    }

    const users = await User.find({
      username: {
        $regex: query.trim(),
        $options: "i",
      },
      _id: { $ne: req.user?.userId },
    })
      .select("username email avatar isOnline lastSeen")
      .limit(20);

    res.status(200).json({
      success: true,
      count: users.length,
      users,
    });
  } catch (error) {
    console.error("Search users error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to search users",
    });
  }
};

// GET USER BY ID
export const getUserById = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;

    const user = await User.findById(id)
      .select("username email avatar isOnline lastSeen");

    if (!user) {
      res.status(404).json({
        message: "User not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      user,
    });
  } catch (error) {
    console.error("Get user by ID error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch user",
    });
  }
};