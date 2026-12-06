import { Router } from "express";
import { getMessages, sendMessage } from "../controllers/chatController.js";
import { requireAuth } from "../middleware/requireAuth.js";

const router = Router();

router.get("/:requestId/messages", requireAuth, getMessages);
router.post("/:requestId/messages", requireAuth, sendMessage);

export default router;