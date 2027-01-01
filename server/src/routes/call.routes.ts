
import { Router } from "express";

import { getCallHistory } from "../controllers/call.controller";
import authMiddleware from "../middlewares/authMiddleware";

const router = Router();

// All call history routes require authentication.
router.use(authMiddleware);

router.get("/", getCallHistory);

export default router;
