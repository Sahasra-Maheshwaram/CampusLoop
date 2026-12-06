import { Router } from "express";
import { updateProfile, changePassword } from "../controllers/accountController.js";
import { requireAuth } from "../middleware/requireAuth.js";

const router = Router();

router.put("/profile", requireAuth, updateProfile);
router.put("/password", requireAuth, changePassword);

export default router;