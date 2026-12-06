import { Router } from "express";
import {
  createRequest,
  getMyRequests,
  acceptRequest,
  rejectRequest,
  cancelRequest,
  completeRequest,
} from "../controllers/requestController.js";
import { requireAuth } from "../middleware/requireAuth.js";

const router = Router();

router.post("/", requireAuth, createRequest);
router.get("/mine", requireAuth, getMyRequests);
router.post("/:id/accept", requireAuth, acceptRequest);
router.post("/:id/reject", requireAuth, rejectRequest);
router.post("/:id/cancel", requireAuth, cancelRequest);
router.post("/:id/complete", requireAuth, completeRequest);

export default router;