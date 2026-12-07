import { Router } from "express";
import {
  getAllCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory
} from "./category.controller";
import { authenticate, authorize } from "../../middlewares/auth";

const router = Router();
router.get("/", getAllCategories);
router.get("/:id", getCategoryById);

router.post("/", authenticate, authorize("admin"), createCategory);
router.put("/:id", authenticate, authorize("admin"), updateCategory);
router.delete("/:id", authenticate, authorize("admin"), deleteCategory);

export default router;
