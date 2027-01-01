import express from "express";
import { authenticateOAuthUser } from "../controllers/auth.controller";

const router = express.Router();

router.post("/oauth", authenticateOAuthUser);

export default router;