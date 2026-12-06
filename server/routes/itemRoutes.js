import { Router } from "express";
import { createItem, listItems, getItem } from "../controllers/itemController.js";
import { getMyItems, updateItem, unlistItem, relistItem } from "../controllers/itemManageController.js";
import { requireAuth } from "../middleware/requireAuth.js";
import { uploadItemImage, verifyImageContent } from "../middleware/upload.js";

const router = Router();

router.get("/", requireAuth, listItems);
router.get("/mine", requireAuth, getMyItems);
router.get("/:id", requireAuth, getItem);
router.post("/", requireAuth, uploadItemImage, verifyImageContent, createItem);
router.put("/:id", requireAuth, updateItem);
router.post("/:id/unlist", requireAuth, unlistItem);
router.post("/:id/relist", requireAuth, relistItem);

export default router;